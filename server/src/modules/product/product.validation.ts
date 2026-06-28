import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(120),
  category: z.string().trim().min(1, 'Category is required').max(60),
  description: z.string().trim().max(500).optional(),
  sellingPrice: z.coerce.number().positive('Selling price must be positive'),
  costPrice: z.coerce.number().nonnegative('Cost price must be positive'),
  imageUrl: z.string().trim().url('Image URL must be a valid URL').optional().or(z.literal('')),
  reorderLevel: z.coerce.number().int().min(0).optional(),
  openingStock: z.coerce.number().int().min(0).optional(),
});

export const updateProductSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().min(1).max(60).optional(),
    description: z.string().trim().max(500).optional(),
    sellingPrice: z.coerce.number().positive().optional(),
    costPrice: z.coerce.number().nonnegative().optional(),
    imageUrl: z.string().trim().url().optional().or(z.literal('')),
    reorderLevel: z.coerce.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field must be provided' });

export const listProductsSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  isActive: z.coerce.boolean().optional(),
});

export const idParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id'),
});

export type CreateProductDto = z.infer<typeof createProductSchema>;
export type UpdateProductDto = z.infer<typeof updateProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsSchema>;
