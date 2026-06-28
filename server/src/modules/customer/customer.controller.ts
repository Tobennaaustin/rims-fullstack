import { Request, Response } from 'express';
import { customerService } from './customer.service';
import { ApiResponse } from '@/shared/http/ApiResponse';
import { asyncHandler } from '@/shared/utils/asyncHandler';

export const customerController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const customer = await customerService.create(req.body, req.user!.id);
    return ApiResponse.created(res, customer, 'Customer created');
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const { items, meta } = await customerService.list(req.query as Record<string, unknown>);
    return ApiResponse.ok(res, items, 'Customers retrieved', meta);
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const customer = await customerService.getById(req.params.id);
    return ApiResponse.ok(res, customer, 'Customer retrieved');
  }),

  history: asyncHandler(async (req: Request, res: Response) => {
    const result = await customerService.purchaseHistory(req.params.id, req.query as Record<string, unknown>);
    return ApiResponse.ok(res, result, 'Purchase history retrieved', result.meta);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const customer = await customerService.update(req.params.id, req.body, req.user!.id);
    return ApiResponse.ok(res, customer, 'Customer updated');
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const customer = await customerService.remove(req.params.id, req.user!.id);
    return ApiResponse.ok(res, customer, 'Customer deactivated');
  }),
};
