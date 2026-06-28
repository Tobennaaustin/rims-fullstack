import { hashPassword, verifyPassword } from '@/utils/password';
import { signAccessToken, verifyAccessToken, verifyRefreshToken, signRefreshToken } from '@/utils/jwt';
import { Role } from '@/constants/roles';

describe('password hashing', () => {
  it('produces a verifiable bcrypt hash', async () => {
    const hash = await hashPassword('Password123');
    expect(hash).not.toBe('Password123');
    expect(await verifyPassword('Password123', hash)).toBe(true);
  });

  it('rejects an incorrect password', async () => {
    const hash = await hashPassword('Password123');
    expect(await verifyPassword('WrongPass1', hash)).toBe(false);
  });
});

describe('JWT signing & verification', () => {
  it('round-trips an access token payload', () => {
    const token = signAccessToken({ id: 'u1', username: 'admin', role: Role.ADMINISTRATOR });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('u1');
    expect(decoded.username).toBe('admin');
    expect(decoded.role).toBe(Role.ADMINISTRATOR);
  });

  it('round-trips a refresh token payload', () => {
    const token = signRefreshToken({ id: 'u1', tokenId: 'abc' });
    const decoded = verifyRefreshToken(token);
    expect(decoded.sub).toBe('u1');
    expect(decoded.tokenId).toBe('abc');
  });

  it('rejects a tampered token', () => {
    const token = signAccessToken({ id: 'u1', username: 'admin', role: Role.ADMINISTRATOR });
    expect(() => verifyAccessToken(`${token}tamper`)).toThrow();
  });
});
