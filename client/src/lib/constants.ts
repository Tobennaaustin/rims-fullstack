import type { Role } from '@/types';

export const ROLE_LABELS: Record<Role, string> = {
  ADMINISTRATOR: 'Administrator',
  SALES_CLERK: 'Sales Clerk',
  INVENTORY_CLERK: 'Inventory Clerk',
};

export const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'TRANSFER', label: 'Transfer' },
  { value: 'CARD', label: 'Card' },
] as const;

/**
 * Client-side mirror of the server permission matrix. Used only to tailor what
 * the UI shows — the server remains the real authority on every request.
 */
export type Permission =
  | 'user:manage'
  | 'product:read'
  | 'product:manage'
  | 'inventory:read'
  | 'inventory:manage'
  | 'supplier:manage'
  | 'customer:manage'
  | 'sale:create'
  | 'sale:read'
  | 'report:read'
  | 'dashboard:read';

const ADMIN: Permission[] = [
  'user:manage',
  'product:read',
  'product:manage',
  'inventory:read',
  'inventory:manage',
  'supplier:manage',
  'customer:manage',
  'sale:create',
  'sale:read',
  'report:read',
  'dashboard:read',
];

const SALES_CLERK: Permission[] = [
  'product:read',
  'customer:manage',
  'sale:create',
  'sale:read',
  'report:read',
  'dashboard:read',
];

const INVENTORY_CLERK: Permission[] = [
  'product:read',
  'product:manage',
  'inventory:read',
  'inventory:manage',
  'supplier:manage',
  'report:read',
  'dashboard:read',
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  ADMINISTRATOR: ADMIN,
  SALES_CLERK: SALES_CLERK,
  INVENTORY_CLERK: INVENTORY_CLERK,
};

export function can(role: Role | undefined, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}
