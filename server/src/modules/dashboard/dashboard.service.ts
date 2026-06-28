import { dashboardRepository } from './dashboard.repository';
import { reportRepository } from '@/modules/report/report.repository';

export const dashboardService = {
  async summary() {
    const [sales, counts, recentSales, topProducts] = await Promise.all([
      dashboardRepository.salesTotals(),
      dashboardRepository.counts(),
      dashboardRepository.recentSales(5),
      reportRepository.topProducts(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), new Date(), 5),
    ]);

    return {
      sales,
      counts,
      recentSales: recentSales.map((s) => s.toJSON()),
      topProducts,
    };
  },

  async salesTrend(days: number) {
    const safeDays = Math.min(90, Math.max(7, days || 14));
    const series = await dashboardRepository.salesTrend(safeDays);
    return { days: safeDays, series };
  },
};
