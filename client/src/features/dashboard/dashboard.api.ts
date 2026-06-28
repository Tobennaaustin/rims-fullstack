import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiEnvelope, DashboardSummary, TrendPoint } from '@/types';

export function useDashboardSummary() {
  return useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<DashboardSummary>>('/dashboard/summary');
      return data.data;
    },
  });
}

export function useSalesTrend(days = 14) {
  return useQuery({
    queryKey: ['dashboard', 'trend', days],
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<{ days: number; series: TrendPoint[] }>>(
        `/dashboard/sales-trend?days=${days}`,
      );
      return data.data;
    },
  });
}
