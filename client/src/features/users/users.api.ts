import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiEnvelope, PaginationMeta, UserRecord } from '@/types';

export function useUsers(query: { page?: number; search?: string }) {
  return useQuery({
    queryKey: ['users', query],
    queryFn: async () => {
      const { data } = await api.get<ApiEnvelope<UserRecord[]>>('/users', { params: query });
      return { items: data.data, meta: data.meta as PaginationMeta };
    },
  });
}

export function useSaveUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id?: string; body: Record<string, unknown> }) => {
      if (id) return (await api.patch<ApiEnvelope<UserRecord>>(`/users/${id}`, body)).data.data;
      return (await api.post<ApiEnvelope<UserRecord>>('/users', body)).data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/users/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}
