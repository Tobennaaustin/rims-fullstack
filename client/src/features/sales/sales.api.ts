import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiEnvelope, PaginationMeta, Sale } from '@/types';

export interface SalesQuery {
  page?: number;
  search?: string;
  from?: string;
  to?: string;
}

export function useSales(query: SalesQuery) {
  return useQuery({
    queryKey: ['sales', query],
    queryFn: async () => {
      const params: Record<string, unknown> = { page: query.page };
      if (query.search) params.search = query.search;
      if (query.from) params.from = new Date(query.from).toISOString();
      if (query.to) {
        const end = new Date(query.to);
        end.setHours(23, 59, 59, 999);
        params.to = end.toISOString();
      }
      const { data } = await api.get<ApiEnvelope<Sale[]>>('/sales', { params });
      return { items: data.data, meta: data.meta as PaginationMeta };
    },
  });
}

export function useSale(id: string | null) {
  return useQuery({
    queryKey: ['sales', 'detail', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<Sale>>(`/sales/${id}`);
      return data.data;
    },
  });
}
