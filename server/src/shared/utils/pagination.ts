import { PaginationMeta } from '@/shared/http/ApiResponse';

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

/** Normalise raw query params into safe pagination values. */
export function getPagination(query: { page?: unknown; limit?: unknown }): PaginationParams {
  const page = Math.max(1, Number.parseInt(String(query.page ?? '1'), 10) || 1);
  const rawLimit = Number.parseInt(String(query.limit ?? '20'), 10) || 20;
  const limit = Math.min(100, Math.max(1, rawLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function buildMeta(page: number, limit: number, total: number): PaginationMeta {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}
