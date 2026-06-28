import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiEnvelope, PaginationMeta, Product } from '@/types';

export interface ProductQuery {
  page?: number;
  search?: string;
  category?: string;
  isActive?: boolean;
}

export function useProducts(query: ProductQuery) {
  return useQuery({
    queryKey: ['products', query],
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<Product[]>>('/products', { params: query });
      return { items: data.data, meta: data.meta as PaginationMeta };
    },
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['products', 'categories'],
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<string[]>>('/products/categories');
      return data.data;
    },
  });
}

export function useSaveProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id?: string; body: Record<string, unknown> }) => {
      if (id) {
        const { data } = await api.patch<ApiEnvelope<Product>>(`/products/${id}`, body);
        return data.data;
      }
      const { data } = await api.post<ApiEnvelope<Product>>('/products', body);
      return data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
  });
}
