import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiEnvelope, Customer, PaymentMethod, Product, Sale } from '@/types';

export interface SalePayload {
  customerId?: string;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  items: { productId: string; quantity: number }[];
}

/** Active products for the POS picker (search-driven). */
export function usePosProducts(search: string) {
  return useQuery({
    queryKey: ['pos', 'products', search],
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<Product[]>>('/products', {
        params: { isActive: true, limit: 100, search: search || undefined },
      });
      return data.data;
    },
  });
}

/** Customer lookup for optionally attaching a buyer. */
export function usePosCustomers(search: string) {
  return useQuery({
    queryKey: ['pos', 'customers', search],
    enabled: search.length > 1,
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<Customer[]>>('/customers', {
        params: { isActive: true, limit: 8, search },
      });
      return data.data;
    },
  });
}

export function useCreateSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SalePayload) => {
      const { data } = await api.post<ApiEnvelope<Sale>>('/sales', payload);
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['pos'] });
    },
  });
}
