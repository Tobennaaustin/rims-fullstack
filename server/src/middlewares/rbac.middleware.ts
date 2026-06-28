import { Request, Response, NextFunction } from 'express';
import { Permission, roleHasPermission } from '@/constants/roles';
import { ForbiddenError, UnauthorizedError } from '@/shared/errors';

/**
 * Guard a route by permission(s). The user must hold at least one of the
 * listed permissions (derived from their role via the permission matrix).
 */
export function authorize(...required: Permission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) throw new UnauthorizedError();
    const allowed = required.some((perm) => roleHasPermission(req.user!.role, perm));
    if (!allowed) {
      throw new ForbiddenError('You do not have permission to perform this action');
    }
    next();
  };
}
