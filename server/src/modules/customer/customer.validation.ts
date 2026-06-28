import { z } from 'zod';

const phone = z.string().trim().min(7, 'Phone is too short').max(30);

export const createCustomerSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(120),
  phone,
  email: z.string().trim().email().toLowerCase().optional().or(z.literal('')),
  address: z.string().trim().max(250).optional(),
  creditBalance: z.coerce.number().min(0).optional(),
});

export const updateCustomerSchema = z
  .object({
    fullName: z.string().trim().min(1).max(120).optional(),
    phone: phone.optional(),
    email: z.string().trim().email().toLowerCase().optional().or(z.literal('')),
    address: z.string().trim().max(250).optional(),
    creditBalance: z.coerce.number().min(0).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field must be provided' });

export const listCustomersSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().optional(),
  isActive: z.coerce.boolean().optional(),
});

export const idParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id'),
});

export type CreateCustomerDto = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerDto = z.infer<typeof updateCustomerSchema>;
