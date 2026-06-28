import { Sale, Product, Customer, Supplier, Inventory } from '@/models';

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

export const dashboardRepository = {
  async salesTotals() {
    const [today, week, month] = await Promise.all([
      Sale.aggregate([
        { $match: { saleDate: { $gte: startOfToday() } } },
        { $group: { _id: null, count: { $sum: 1 }, total: { $sum: '$totalAmount' } } },
      ]),
      Sale.aggregate([
        { $match: { saleDate: { $gte: daysAgo(7) } } },
        { $group: { _id: null, count: { $sum: 1 }, total: { $sum: '$totalAmount' } } },
      ]),
      Sale.aggregate([
        { $match: { saleDate: { $gte: daysAgo(30) } } },
        { $group: { _id: null, count: { $sum: 1 }, total: { $sum: '$totalAmount' } } },
      ]),
    ]);
    const pick = (rows: Array<{ count: number; total: number }>) => ({
      count: rows[0]?.count ?? 0,
      total: Math.round((rows[0]?.total ?? 0) * 100) / 100,
    });
    return { today: pick(today), week: pick(week), month: pick(month) };
  },

  async counts() {
    const [products, customers, suppliers, lowStock] = await Promise.all([
      Product.countDocuments({ isActive: true }),
      Customer.countDocuments({ isActive: true }),
      Supplier.countDocuments({ isActive: true }),
      Inventory.aggregate([
        { $lookup: { from: 'products', localField: 'product', foreignField: '_id', as: 'product' } },
        { $unwind: '$product' },
        { $match: { 'product.isActive': true, $expr: { $lte: ['$quantityInStock', '$product.reorderLevel'] } } },
        { $count: 'total' },
      ]),
    ]);
    return {
      activeProducts: products,
      activeCustomers: customers,
      activeSuppliers: suppliers,
      lowStockCount: lowStock[0]?.total ?? 0,
    };
  },

  async recentSales(limit: number) {
    return Sale.find()
      .populate('customer', 'fullName')
      .populate('soldBy', 'username fullName')
      .sort({ saleDate: -1 })
      .limit(limit);
  },

  async salesTrend(days: number) {
    const from = daysAgo(days);
    return Sale.aggregate([
      { $match: { saleDate: { $gte: from } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$saleDate' } },
          total: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', total: { $round: ['$total', 2] }, count: 1 } },
    ]);
  },
};
