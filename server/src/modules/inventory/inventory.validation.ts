import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const stockInSchema = z.object({
  productId: objectId,
  quantity: z.coerce.number().int().positive('Quantity must be a positive whole number'),
  reason: z.string().trim().max(200).optional(),
  reference: z.string().trim().max(100).optional(),
});

/**
 * Stock adjustment. Either set an absolute `newQuantity` (e.g. after a physical
 * count) or apply a signed `delta`. Exactly one must be provided.
 */
export const adjustStockSchema = z
  .object({
    productId: objectId,
    newQuantity: z.coerce.number().int().min(0).optional(),
    delta: z.coerce.number().int().optional(),
    reason: z.string().trim().min(1, 'A reason is required for adjustments').max(200),
  })
  .refine((d) => d.newQuantity !== undefined || d.delta !== undefined, {
    message: 'Provide either newQuantity or delta',
  })
  .refine((d) => !(d.newQuantity !== undefined && d.delta !== undefined), {
    message: 'Provide only one of newQuantity or delta',
  });

export const listInventorySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().optional(),
  lowStockOnly: z.coerce.boolean().optional(),
});

export const movementsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const productIdParamSchema = z.object({
  productId: objectId,
});

export type StockInDto = z.infer<typeof stockInSchema>;
export type AdjustStockDto = z.infer<typeof adjustStockSchema>;
