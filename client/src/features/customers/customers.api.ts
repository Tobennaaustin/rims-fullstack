import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiEnvelope, Customer, PaginationMeta, Sale } from '@/types';

export function useCustomers(query: { page?: number; search?: string }) {
  return useQuery({
    queryKey: ['customers', query],
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<Customer[]>>('/customers', { params: query });
      return { items: data.data, meta: data.meta as PaginationMeta };
    },
  });
}

interface HistoryResponse {
  customer: Customer;
  sales: Sale[];
  summary: { pageSpent: number; salesCount: number };
}

export function useCustomerHistory(id: string | null) {
  return useQuery({
    queryKey: ['customers', 'history', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<HistoryResponse>>(`/customers/${id}/history`);
      return data.data;
    },
  });
}

export function useSaveCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id?: string; body: Record<string, unknown> }) => {
      if (id) return (await api.patch<ApiEnvelope<Customer>>(`/customers/${id}`, body)).data.data;
      return (await api.post<ApiEnvelope<Customer>>('/customers', body)).data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['customers'] }),
  });
}

export function useDeleteCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/customers/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['customers'] }),
  });
}
