import { z } from 'zod';
import { PAYMENT_METHODS, PaymentMethod } from '@/constants';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const createSaleSchema = z.object({
  customerId: objectId.optional(),
  paymentMethod: z.enum(PAYMENT_METHODS as unknown as [PaymentMethod, ...PaymentMethod[]]),
  amountPaid: z.coerce.number().nonnegative('Amount paid cannot be negative'),
  items: z
    .array(
      z.object({
        productId: objectId,
        quantity: z.coerce.number().int().positive('Quantity must be a positive whole number'),
      }),
    )
    .min(1, 'A sale must contain at least one item'),
});

export const listSalesSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().optional(),
  customerId: objectId.optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

export const idParamSchema = z.object({
  id: objectId,
});

export type CreateSaleDto = z.infer<typeof createSaleSchema>;
export type ListSalesQuery = z.infer<typeof listSalesSchema>;
