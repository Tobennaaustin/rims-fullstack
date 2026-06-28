import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiEnvelope, InventoryRow, Movement, PaginationMeta } from '@/types';

export function useInventory(query: { page?: number; search?: string; lowStockOnly?: boolean }) {
  return useQuery({
    queryKey: ['inventory', query],
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<InventoryRow[]>>('/inventory', { params: query });
      return { items: data.data, meta: data.meta as PaginationMeta };
    },
  });
}

export function useMovements(productId: string | null) {
  return useQuery({
    queryKey: ['inventory', 'movements', productId],
    enabled: Boolean(productId),
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<Movement[]>>(`/inventory/${productId}/movements`);
      return data.data;
    },
  });
}

export function useStockIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { productId: string; quantity: number; reason?: string; reference?: string }) =>
      api.post('/inventory/stock-in', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useAdjustStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { productId: string; newQuantity?: number; delta?: number; reason: string }) =>
      api.post('/inventory/adjust', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}
