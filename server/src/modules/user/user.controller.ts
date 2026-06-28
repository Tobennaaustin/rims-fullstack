import { Request, Response } from 'express';
import { userService } from './user.service';
import { ApiResponse } from '@/shared/http/ApiResponse';
import { asyncHandler } from '@/shared/utils/asyncHandler';
import { UnauthorizedError } from '@/shared/errors';

export const userController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const actorId = req.user!.id;
    const user = await userService.create(req.body, actorId);
    return ApiResponse.created(res, user, 'User created');
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const { items, meta } = await userService.list(req.query as Record<string, unknown>);
    return ApiResponse.ok(res, items, 'Users retrieved', meta);
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.getById(req.params.id);
    return ApiResponse.ok(res, user, 'User retrieved');
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.update(req.params.id, req.body, req.user!.id);
    return ApiResponse.ok(res, user, 'User updated');
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();
    const user = await userService.deactivate(req.params.id, req.user.id);
    return ApiResponse.ok(res, user, 'User deactivated');
  }),
};
