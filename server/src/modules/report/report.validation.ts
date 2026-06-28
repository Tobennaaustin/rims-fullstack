import { z } from 'zod';

const format = z.enum(['json', 'pdf', 'excel']).optional();
const dateString = z.string().datetime().optional();

export const salesReportSchema = z.object({
  from: dateString,
  to: dateString,
  granularity: z.enum(['day', 'week', 'month']).optional(),
  format,
});

export const topProductsSchema = z.object({
  from: dateString,
  to: dateString,
  limit: z.coerce.number().int().min(1).max(50).optional(),
  format,
});

export const rangeReportSchema = z.object({
  from: dateString,
  to: dateString,
  format,
});

export const simpleReportSchema = z.object({
  format,
});

export type ReportFormat = 'json' | 'pdf' | 'excel';
