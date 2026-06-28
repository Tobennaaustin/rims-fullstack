import { Sale, SaleItem, Inventory, Customer, Purchase } from '@/models';

export type Granularity = 'day' | 'week' | 'month';

const FORMAT: Record<Granularity, string> = {
  day: '%Y-%m-%d',
  week: '%Y-W%V',
  month: '%Y-%m',
};

export const reportRepository = {
  /** Sales grouped into time buckets within [from, to]. */
  async salesByPeriod(from: Date, to: Date, granularity: Granularity) {
    return Sale.aggregate([
      { $match: { saleDate: { $gte: from, $lte: to } } },
      {
        $group: {
          _id: { $dateToString: { format: FORMAT[granularity], date: '$saleDate' } },
          salesCount: { $sum: 1 },
          subTotal: { $sum: '$subTotal' },
          vatAmount: { $sum: '$vatAmount' },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          period: '$_id',
          salesCount: 1,
          subTotal: { $round: ['$subTotal', 2] },
          vatAmount: { $round: ['$vatAmount', 2] },
          totalAmount: { $round: ['$totalAmount', 2] },
        },
      },
    ]);
  },

  /** Single-row sales totals for a range. */
  async salesSummary(from: Date, to: Date) {
    const [row] = await Sale.aggregate([
      { $match: { saleDate: { $gte: from, $lte: to } } },
      {
        $group: {
          _id: null,
          salesCount: { $sum: 1 },
          subTotal: { $sum: '$subTotal' },
          vatAmount: { $sum: '$vatAmount' },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
      { $project: { _id: 0, salesCount: 1, subTotal: 1, vatAmount: 1, totalAmount: 1 } },
    ]);
    return row ?? { salesCount: 0, subTotal: 0, vatAmount: 0, totalAmount: 0 };
  },

  /** Best-selling products by quantity within a range. */
  async topProducts(from: Date, to: Date, limit: number) {
    return SaleItem.aggregate([
      {
        $lookup: { from: 'sales', localField: 'sale', foreignField: '_id', as: 'sale' },
      },
      { $unwind: '$sale' },
      { $match: { 'sale.saleDate': { $gte: from, $lte: to } } },
      {
        $group: {
          _id: '$product',
          productName: { $first: '$productName' },
          quantitySold: { $sum: '$quantity' },
          revenue: { $sum: '$subtotal' },
        },
      },
      { $sort: { quantitySold: -1 } },
      { $limit: limit },
      {
        $project: {
          _id: 0,
          productId: '$_id',
          productName: 1,
          quantitySold: 1,
          revenue: { $round: ['$revenue', 2] },
        },
      },
    ]);
  },

  /** Inventory valuation snapshot across all active products. */
  async inventoryValuation() {
    return Inventory.aggregate([
      { $lookup: { from: 'products', localField: 'product', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' },
      { $match: { 'product.isActive': true } },
      {
        $project: {
          _id: 0,
          productId: '$product._id',
          name: '$product.name',
          category: '$product.category',
          quantityInStock: 1,
          reorderLevel: '$product.reorderLevel',
          costPrice: '$product.costPrice',
          sellingPrice: '$product.sellingPrice',
          stockValue: { $round: [{ $multiply: ['$quantityInStock', '$product.costPrice'] }, 2] },
          isLow: { $lte: ['$quantityInStock', '$product.reorderLevel'] },
        },
      },
      { $sort: { name: 1 } },
    ]);
  },

  /** Suppliers with aggregated purchase totals. */
  async supplierReport() {
    return Supplier_aggregate();
  },

  /** Customers with aggregated spend within a range. */
  async customerReport(from: Date, to: Date) {
    return Customer.aggregate([
      { $match: { isActive: true } },
      {
        $lookup: {
          from: 'sales',
          let: { customerId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$customer', '$$customerId'] },
                saleDate: { $gte: from, $lte: to },
              },
            },
          ],
          as: 'sales',
        },
      },
      {
        $project: {
          _id: 0,
          customerId: '$_id',
          fullName: 1,
          phone: 1,
          salesCount: { $size: '$sales' },
          totalSpent: { $round: [{ $sum: '$sales.totalAmount' }, 2] },
        },
      },
      { $sort: { totalSpent: -1 } },
    ]);
  },
};

/** Supplier purchase aggregation kept separate for readability. */
async function Supplier_aggregate() {
  return Purchase.aggregate([
    {
      $group: {
        _id: '$supplier',
        purchaseCount: { $sum: 1 },
        totalPurchased: { $sum: '$totalAmount' },
        lastPurchase: { $max: '$purchaseDate' },
      },
    },
    { $lookup: { from: 'suppliers', localField: '_id', foreignField: '_id', as: 'supplier' } },
    { $unwind: '$supplier' },
    {
      $project: {
        _id: 0,
        supplierId: '$_id',
        companyName: '$supplier.companyName',
        contactPerson: '$supplier.contactPerson',
        purchaseCount: 1,
        totalPurchased: { $round: ['$totalPurchased', 2] },
        lastPurchase: 1,
      },
    },
    { $sort: { totalPurchased: -1 } },
  ]);
}
