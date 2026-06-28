import crypto from 'crypto';
import { env } from '@/config/env';
import { authRepository } from './auth.repository';
import { hashPassword, verifyPassword } from '@/utils/password';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '@/utils/jwt';
import { ForbiddenError, UnauthorizedError, NotFoundError, BadRequestError } from '@/shared/errors';
import { activityLogService } from '@/services/activityLog.service';
import { AuditAction } from '@/constants';
import { IUser } from '@/models';
import { Role } from '@/constants/roles';
import { LoginDto, ResetPasswordDto, ChangePasswordDto } from './auth.validation';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface PublicUser {
  id: string;
  username: string;
  fullName: string;
  email?: string;
  role: Role;
}

function toPublic(user: IUser): PublicUser {
  return {
    id: user._id.toString(),
    username: user.username,
    fullName: user.fullName,
    ...(user.email ? { email: user.email } : {}),
    role: user.role,
  };
}

/** SHA-256 of a refresh token; only the hash is stored, never the token itself. */
function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function issueTokens(user: IUser): Promise<AuthTokens> {
  const accessToken = signAccessToken({ id: user._id.toString(), username: user.username, role: user.role });
  const tokenId = crypto.randomUUID();
  const refreshToken = signRefreshToken({ id: user._id.toString(), tokenId });
  user.refreshTokenHash = hashToken(refreshToken);
  await authRepository.save(user);
  return { accessToken, refreshToken };
}

export const authService = {
  async login(dto: LoginDto, ip?: string): Promise<{ user: PublicUser; tokens: AuthTokens }> {
    const user = await authRepository.findByUsernameWithSecret(dto.username);

    // Uniform failure messaging to avoid user enumeration.
    if (!user) throw new UnauthorizedError('Invalid username or password');

    if (user.isLocked) {
      throw new ForbiddenError('Account is temporarily locked due to failed login attempts. Try again later.');
    }
    if (!user.isActive) {
      throw new ForbiddenError('Account is deactivated. Contact an administrator.');
    }

    const valid = await verifyPassword(dto.password, user.passwordHash);
    if (!valid) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= env.maxLoginAttempts) {
        user.lockUntil = new Date(Date.now() + env.lockTimeMinutes * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await authRepository.save(user);
      throw new UnauthorizedError('Invalid username or password');
    }

    // Successful login resets lock state.
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    const tokens = await issueTokens(user);

    await activityLogService.record({
      userId: user._id,
      action: AuditAction.LOGIN,
      description: `User ${user.username} logged in`,
      entityType: 'User',
      entityId: user._id,
      ipAddress: ip,
    });

    return { user: toPublic(user), tokens };
  },

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const payload = verifyRefreshToken(refreshToken);
    const user = await authRepository.findByIdWithSecret(payload.sub);
    if (!user || !user.isActive) throw new UnauthorizedError('Invalid refresh token');

    // Token rotation: the presented token must match the stored hash.
    if (!user.refreshTokenHash || user.refreshTokenHash !== hashToken(refreshToken)) {
      throw new UnauthorizedError('Refresh token has been revoked');
    }

    return issueTokens(user);
  },

  async logout(userId: string, ip?: string): Promise<void> {
    const user = await authRepository.findByIdWithSecret(userId);
    if (user) {
      user.refreshTokenHash = null;
      await authRepository.save(user);
      await activityLogService.record({
        userId: user._id,
        action: AuditAction.LOGOUT,
        description: `User ${user.username} logged out`,
        ipAddress: ip,
      });
    }
  },

  async me(userId: string): Promise<PublicUser> {
    const user = await authRepository.findById(userId);
    if (!user) throw new NotFoundError('User');
    return toPublic(user);
  },

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await authRepository.findByIdWithSecret(userId);
    if (!user) throw new NotFoundError('User');
    const valid = await verifyPassword(dto.currentPassword, user.passwordHash);
    if (!valid) throw new BadRequestError('Current password is incorrect');
    user.passwordHash = await hashPassword(dto.newPassword);
    user.refreshTokenHash = null; // force re-login everywhere
    await authRepository.save(user);
  },

  /**
   * Generate a reset token. In production the token is emailed; here it is
   * returned so the flow is testable without an email provider.
   */
  async forgotPassword(username: string): Promise<{ resetToken: string } | null> {
    const user = await authRepository.findByUsernameWithSecret(username);
    if (!user) return null; // do not reveal whether the account exists
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1h
    await authRepository.save(user);
    return { resetToken };
  },

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const user = await authRepository.findByResetToken(dto.token);
    if (!user) throw new BadRequestError('Invalid or expired reset token');
    user.passwordHash = await hashPassword(dto.newPassword);
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    user.refreshTokenHash = null;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await authRepository.save(user);
  },
};
