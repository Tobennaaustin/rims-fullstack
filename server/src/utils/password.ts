import bcrypt from 'bcryptjs';
import { env } from '@/config/env';

/** Hash a plaintext password with the configured bcrypt cost factor (>= 12). */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, env.bcryptSaltRounds);
}

/** Constant-time comparison of a candidate password against a stored hash. */
export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
