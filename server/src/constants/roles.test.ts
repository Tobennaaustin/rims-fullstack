import {
  Role,
  Permission,
  permissionsForRole,
  roleHasPermission,
  ALL_PERMISSIONS,
} from '@/constants/roles';

describe('RBAC permission matrix', () => {
  it('grants the administrator every permission', () => {
    const adminPerms = permissionsForRole(Role.ADMINISTRATOR);
    expect(adminPerms).toEqual(ALL_PERMISSIONS);
    ALL_PERMISSIONS.forEach((p) => expect(roleHasPermission(Role.ADMINISTRATOR, p)).toBe(true));
  });

  it('lets the sales clerk create sales but not delete products', () => {
    expect(roleHasPermission(Role.SALES_CLERK, Permission.SALE_CREATE)).toBe(true);
    expect(roleHasPermission(Role.SALES_CLERK, Permission.PRODUCT_DELETE)).toBe(false);
    expect(roleHasPermission(Role.SALES_CLERK, Permission.USER_CREATE)).toBe(false);
  });

  it('lets the inventory clerk manage stock but not make sales', () => {
    expect(roleHasPermission(Role.INVENTORY_CLERK, Permission.INVENTORY_MANAGE)).toBe(true);
    expect(roleHasPermission(Role.INVENTORY_CLERK, Permission.PRODUCT_CREATE)).toBe(true);
    expect(roleHasPermission(Role.INVENTORY_CLERK, Permission.SALE_CREATE)).toBe(false);
  });

  it('never grants user management to non-administrators', () => {
    [Role.SALES_CLERK, Role.INVENTORY_CLERK].forEach((role) => {
      expect(roleHasPermission(role, Permission.USER_CREATE)).toBe(false);
      expect(roleHasPermission(role, Permission.USER_DELETE)).toBe(false);
    });
  });
});
