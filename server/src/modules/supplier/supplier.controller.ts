import { Request, Response } from 'express';
import { supplierService } from './supplier.service';
import { ApiResponse } from '@/shared/http/ApiResponse';
import { asyncHandler } from '@/shared/utils/asyncHandler';

export const supplierController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const supplier = await supplierService.create(req.body, req.user!.id);
    return ApiResponse.created(res, supplier, 'Supplier created');
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const { items, meta } = await supplierService.list(req.query as Record<string, unknown>);
    return ApiResponse.ok(res, items, 'Suppliers retrieved', meta);
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const supplier = await supplierService.getById(req.params.id);
    return ApiResponse.ok(res, supplier, 'Supplier retrieved');
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const supplier = await supplierService.update(req.params.id, req.body, req.user!.id);
    return ApiResponse.ok(res, supplier, 'Supplier updated');
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const supplier = await supplierService.remove(req.params.id, req.user!.id);
    return ApiResponse.ok(res, supplier, 'Supplier deactivated');
  }),
};
