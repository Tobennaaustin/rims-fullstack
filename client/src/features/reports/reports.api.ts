import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiEnvelope, ReportMeta } from '@/types';

export type ReportType = 'sales' | 'top-products' | 'inventory' | 'low-stock' | 'suppliers' | 'customers';

export interface ReportParams {
  from?: string;
  to?: string;
  granularity?: 'day' | 'week' | 'month';
  limit?: number;
}

/** Build the query string shared by JSON preview and file downloads. */
export function reportQuery(params: ReportParams, format?: 'pdf' | 'excel'): string {
  const sp = new URLSearchParams();
  if (params.from) sp.set('from', new Date(params.from).toISOString());
  if (params.to) {
    const end = new Date(params.to);
    end.setHours(23, 59, 59, 999);
    sp.set('to', end.toISOString());
  }
  if (params.granularity) sp.set('granularity', params.granularity);
  if (params.limit) sp.set('limit', String(params.limit));
  if (format) sp.set('format', format);
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export function useReport(type: ReportType, params: ReportParams) {
  return useQuery({
    queryKey: ['reports', type, params],
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<ReportMeta>>(`/reports/${type}${reportQuery(params)}`);
      return data.data;
    },
  });
}
