import { Request, Response } from 'express';
import { authService } from './auth.service';
import { ApiResponse } from '@/shared/http/ApiResponse';
import { asyncHandler } from '@/shared/utils/asyncHandler';
import { UnauthorizedError } from '@/shared/errors';

export const authController = {
  login: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body, req.ip);
    return ApiResponse.ok(res, result, 'Login successful');
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const tokens = await authService.refresh(req.body.refreshToken);
    return ApiResponse.ok(res, tokens, 'Token refreshed');
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();
    await authService.logout(req.user.id, req.ip);
    return ApiResponse.ok(res, null, 'Logged out');
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();
    const user = await authService.me(req.user.id);
    return ApiResponse.ok(res, user, 'Current user');
  }),

  changePassword: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();
    await authService.changePassword(req.user.id, req.body);
    return ApiResponse.ok(res, null, 'Password changed');
  }),

  forgotPassword: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.forgotPassword(req.body.username);
    // Always 200 to avoid account enumeration; token returned only if it exists.
    return ApiResponse.ok(res, result, 'If the account exists, a reset token has been issued');
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    await authService.resetPassword(req.body);
    return ApiResponse.ok(res, null, 'Password has been reset');
  }),
};
