import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiEnvelope, PaginationMeta, Supplier } from '@/types';

export function useSuppliers(query: { page?: number; search?: string }) {
  return useQuery({
    queryKey: ['suppliers', query],
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<Supplier[]>>('/suppliers', { params: query });
      return { items: data.data, meta: data.meta as PaginationMeta };
    },
  });
}

export function useSaveSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id?: string; body: Record<string, unknown> }) => {
      if (id) return (await api.patch<ApiEnvelope<Supplier>>(`/suppliers/${id}`, body)).data.data;
      return (await api.post<ApiEnvelope<Supplier>>('/suppliers', body)).data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['suppliers'] }),
  });
}

export function useDeleteSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/suppliers/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['suppliers'] }),
  });
}
