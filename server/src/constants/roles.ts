/**
 * Single source of truth for roles, permissions, and the role→permission matrix.
 * RBAC middleware resolves a user's role to this permission set.
 */

export const Role = {
  ADMINISTRATOR: 'ADMINISTRATOR',
  SALES_CLERK: 'SALES_CLERK',
  INVENTORY_CLERK: 'INVENTORY_CLERK',
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export const ROLES: readonly Role[] = Object.values(Role);

export const Permission = {
  // Users
  USER_CREATE: 'user:create',
  USER_READ: 'user:read',
  USER_UPDATE: 'user:update',
  USER_DELETE: 'user:delete',
  // Products
  PRODUCT_CREATE: 'product:create',
  PRODUCT_READ: 'product:read',
  PRODUCT_UPDATE: 'product:update',
  PRODUCT_DELETE: 'product:delete',
  // Inventory
  INVENTORY_READ: 'inventory:read',
  INVENTORY_MANAGE: 'inventory:manage',
  // Suppliers
  SUPPLIER_CREATE: 'supplier:create',
  SUPPLIER_READ: 'supplier:read',
  SUPPLIER_UPDATE: 'supplier:update',
  SUPPLIER_DELETE: 'supplier:delete',
  // Customers
  CUSTOMER_CREATE: 'customer:create',
  CUSTOMER_READ: 'customer:read',
  CUSTOMER_UPDATE: 'customer:update',
  CUSTOMER_DELETE: 'customer:delete',
  // Sales / POS
  SALE_CREATE: 'sale:create',
  SALE_READ: 'sale:read',
  // Reports & dashboard
  REPORT_READ: 'report:read',
  DASHBOARD_READ: 'dashboard:read',
  // Settings
  SETTINGS_MANAGE: 'settings:manage',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

export const ALL_PERMISSIONS: readonly Permission[] = Object.values(Permission);

const SALES_CLERK_PERMISSIONS: readonly Permission[] = [
  Permission.PRODUCT_READ,
  Permission.CUSTOMER_CREATE,
  Permission.CUSTOMER_READ,
  Permission.CUSTOMER_UPDATE,
  Permission.SALE_CREATE,
  Permission.SALE_READ,
  Permission.REPORT_READ,
  Permission.DASHBOARD_READ,
];

const INVENTORY_CLERK_PERMISSIONS: readonly Permission[] = [
  Permission.PRODUCT_CREATE,
  Permission.PRODUCT_READ,
  Permission.PRODUCT_UPDATE,
  Permission.PRODUCT_DELETE,
  Permission.INVENTORY_READ,
  Permission.INVENTORY_MANAGE,
  Permission.SUPPLIER_CREATE,
  Permission.SUPPLIER_READ,
  Permission.SUPPLIER_UPDATE,
  Permission.SUPPLIER_DELETE,
  Permission.REPORT_READ,
  Permission.DASHBOARD_READ,
];

/** Administrator receives the full permission superset automatically. */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  [Role.ADMINISTRATOR]: ALL_PERMISSIONS,
  [Role.SALES_CLERK]: SALES_CLERK_PERMISSIONS,
  [Role.INVENTORY_CLERK]: INVENTORY_CLERK_PERMISSIONS,
};

export function permissionsForRole(role: Role): readonly Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return permissionsForRole(role).includes(permission);
}
