import { z } from 'zod';
import { ROLES, Role } from '@/constants/roles';

const strongPassword = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

const roleEnum = z.enum(ROLES as unknown as [Role, ...Role[]]);

export const createUserSchema = z.object({
  username: z.string().trim().min(3).max(30).toLowerCase(),
  fullName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().toLowerCase().optional(),
  password: strongPassword,
  role: roleEnum,
});

export const updateUserSchema = z
  .object({
    fullName: z.string().trim().min(1).max(100).optional(),
    email: z.string().trim().email().toLowerCase().optional(),
    role: roleEnum.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field must be provided' });

export const listUsersSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().optional(),
  role: roleEnum.optional(),
  isActive: z.coerce.boolean().optional(),
});

export const idParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id'),
});

export type CreateUserDto = z.infer<typeof createUserSchema>;
export type UpdateUserDto = z.infer<typeof updateUserSchema>;
export type ListUsersQuery = z.infer<typeof listUsersSchema>;
