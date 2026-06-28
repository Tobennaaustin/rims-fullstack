import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import { env } from '@/config/env';
import { Role } from '@/constants/roles';
import { UnauthorizedError } from '@/shared/errors';

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  username: string;
  role: Role;
}

export interface RefreshTokenPayload extends JwtPayload {
  sub: string;
  tokenId: string;
}

export function signAccessToken(payload: { id: string; username: string; role: Role }): string {
  const options: SignOptions = { expiresIn: env.jwt.accessExpiresIn as SignOptions['expiresIn'] };
  return jwt.sign(
    { sub: payload.id, username: payload.username, role: payload.role },
    env.jwt.accessSecret,
    options,
  );
}

export function signRefreshToken(payload: { id: string; tokenId: string }): string {
  const options: SignOptions = { expiresIn: env.jwt.refreshExpiresIn as SignOptions['expiresIn'] };
  return jwt.sign({ sub: payload.id, tokenId: payload.tokenId }, env.jwt.refreshSecret, options);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    return jwt.verify(token, env.jwt.accessSecret) as AccessTokenPayload;
  } catch {
    throw new UnauthorizedError('Invalid or expired access token');
  }
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  try {
    return jwt.verify(token, env.jwt.refreshSecret) as RefreshTokenPayload;
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }
}
