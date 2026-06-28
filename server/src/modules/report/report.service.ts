import { reportRepository, Granularity } from './report.repository';
import { ReportMeta } from './report.export';
import { env } from '@/config/env';

function money(value: number): string {
  return `${env.currency} ${(value ?? 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Default range = last 30 days when caller omits bounds. */
function resolveRange(from?: string, to?: string): { from: Date; to: Date; label: string } {
  const toDate = to ? new Date(to) : new Date();
  const fromDate = from ? new Date(from) : new Date(toDate.getTime() - 30 * 24 * 60 * 60 * 1000);
  const label = `${fromDate.toLocaleDateString()} – ${toDate.toLocaleDateString()}`;
  return { from: fromDate, to: toDate, label };
}

export const reportService = {
  async salesReport(opts: { from?: string; to?: string; granularity?: Granularity }): Promise<ReportMeta> {
    const { from, to, label } = resolveRange(opts.from, opts.to);
    const granularity = opts.granularity ?? 'day';
    const rows = await reportRepository.salesByPeriod(from, to, granularity);
    const summary = await reportRepository.salesSummary(from, to);

    return {
      title: `Sales Report (${granularity})`,
      subtitle: `Period: ${label}`,
      columns: [
        { header: 'Period', key: 'period', width: 18 },
        { header: 'Sales', key: 'salesCount', width: 10, align: 'right' },
        { header: 'Subtotal', key: 'subTotal', width: 18, align: 'right', money: true },
        { header: 'VAT', key: 'vatAmount', width: 16, align: 'right', money: true },
        { header: 'Total', key: 'totalAmount', width: 18, align: 'right', money: true },
      ],
      rows,
      summary: [
        { label: 'Total transactions', value: String(summary.salesCount) },
        { label: 'Gross subtotal', value: money(summary.subTotal) },
        { label: 'VAT collected', value: money(summary.vatAmount) },
        { label: 'Total revenue', value: money(summary.totalAmount) },
      ],
    };
  },

  async topProductsReport(opts: { from?: string; to?: string; limit?: number }): Promise<ReportMeta> {
    const { from, to, label } = resolveRange(opts.from, opts.to);
    const rows = await reportRepository.topProducts(from, to, opts.limit ?? 10);
    return {
      title: 'Top-Selling Products',
      subtitle: `Period: ${label}`,
      columns: [
        { header: 'Product', key: 'productName', width: 30 },
        { header: 'Qty Sold', key: 'quantitySold', width: 14, align: 'right' },
        { header: 'Revenue', key: 'revenue', width: 20, align: 'right', money: true },
      ],
      rows,
      summary: [{ label: 'Products listed', value: String(rows.length) }],
    };
  },

  async inventoryReport(): Promise<ReportMeta> {
    const rows = await reportRepository.inventoryValuation();
    const totalValue = rows.reduce((sum, r) => sum + (Number(r.stockValue) || 0), 0);
    return {
      title: 'Inventory Valuation Report',
      subtitle: `As at ${new Date().toLocaleDateString()}`,
      columns: [
        { header: 'Product', key: 'name', width: 26 },
        { header: 'Category', key: 'category', width: 18 },
        { header: 'In Stock', key: 'quantityInStock', width: 12, align: 'right' },
        { header: 'Reorder', key: 'reorderLevel', width: 10, align: 'right' },
        { header: 'Cost', key: 'costPrice', width: 14, align: 'right', money: true },
        { header: 'Stock Value', key: 'stockValue', width: 18, align: 'right', money: true },
      ],
      rows,
      summary: [
        { label: 'Distinct products', value: String(rows.length) },
        { label: 'Total stock value (cost)', value: money(totalValue) },
      ],
    };
  },

  async lowStockReport(): Promise<ReportMeta> {
    const raw = await reportRepository.inventoryValuation();
    const rows = raw.filter((r) => r.isLow);
    return {
      title: 'Low-Stock Report',
      subtitle: `As at ${new Date().toLocaleDateString()}`,
      columns: [
        { header: 'Product', key: 'name', width: 28 },
        { header: 'Category', key: 'category', width: 20 },
        { header: 'In Stock', key: 'quantityInStock', width: 14, align: 'right' },
        { header: 'Reorder Level', key: 'reorderLevel', width: 14, align: 'right' },
      ],
      rows,
      summary: [{ label: 'Items at or below reorder level', value: String(rows.length) }],
    };
  },

  async supplierReport(): Promise<ReportMeta> {
    const rows = await reportRepository.supplierReport();
    const total = rows.reduce((sum, r) => sum + (Number(r.totalPurchased) || 0), 0);
    return {
      title: 'Supplier Purchase Report',
      columns: [
        { header: 'Company', key: 'companyName', width: 26 },
        { header: 'Contact', key: 'contactPerson', width: 20 },
        { header: 'Purchases', key: 'purchaseCount', width: 12, align: 'right' },
        { header: 'Total Purchased', key: 'totalPurchased', width: 20, align: 'right', money: true },
        { header: 'Last Purchase', key: 'lastPurchase', width: 16 },
      ],
      rows,
      summary: [
        { label: 'Suppliers with purchases', value: String(rows.length) },
        { label: 'Total procurement value', value: money(total) },
      ],
    };
  },

  async customerReport(opts: { from?: string; to?: string }): Promise<ReportMeta> {
    const { from, to, label } = resolveRange(opts.from, opts.to);
    const rows = await reportRepository.customerReport(from, to);
    const total = rows.reduce((sum, r) => sum + (Number(r.totalSpent) || 0), 0);
    return {
      title: 'Customer Sales Report',
      subtitle: `Period: ${label}`,
      columns: [
        { header: 'Customer', key: 'fullName', width: 26 },
        { header: 'Phone', key: 'phone', width: 18 },
        { header: 'Purchases', key: 'salesCount', width: 12, align: 'right' },
        { header: 'Total Spent', key: 'totalSpent', width: 20, align: 'right', money: true },
      ],
      rows,
      summary: [
        { label: 'Customers', value: String(rows.length) },
        { label: 'Total customer spend', value: money(total) },
      ],
    };
  },
};
