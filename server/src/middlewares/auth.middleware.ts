import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '@/utils/jwt';
import { UnauthorizedError } from '@/shared/errors';
import { Role } from '@/constants/roles';

/**
 * Verify the Bearer access token and attach the authenticated principal to
 * `req.user`. Throws 401 when the token is missing, malformed, or invalid.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new UnauthorizedError('Authentication required');
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyAccessToken(token);

  req.user = {
    id: payload.sub,
    username: payload.username,
    role: payload.role as Role,
  };
  next();
}
