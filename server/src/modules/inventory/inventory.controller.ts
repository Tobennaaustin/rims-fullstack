import { Request, Response } from 'express';
import { inventoryService } from './inventory.service';
import { ApiResponse } from '@/shared/http/ApiResponse';
import { asyncHandler } from '@/shared/utils/asyncHandler';

export const inventoryController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { items, meta } = await inventoryService.list(req.query as Record<string, unknown>);
    return ApiResponse.ok(res, items, 'Inventory retrieved', meta);
  }),

  lowStock: asyncHandler(async (_req: Request, res: Response) => {
    const items = await inventoryService.lowStock();
    return ApiResponse.ok(res, items, 'Low-stock items retrieved');
  }),

  getByProduct: asyncHandler(async (req: Request, res: Response) => {
    const item = await inventoryService.getByProduct(req.params.productId);
    return ApiResponse.ok(res, item, 'Inventory record retrieved');
  }),

  movements: asyncHandler(async (req: Request, res: Response) => {
    const { items, meta } = await inventoryService.movements(
      req.params.productId,
      req.query as Record<string, unknown>,
    );
    return ApiResponse.ok(res, items, 'Stock movements retrieved', meta);
  }),

  stockIn: asyncHandler(async (req: Request, res: Response) => {
    const result = await inventoryService.stockIn(req.body, req.user!.id);
    return ApiResponse.ok(res, result, 'Stock added');
  }),

  adjust: asyncHandler(async (req: Request, res: Response) => {
    const result = await inventoryService.adjust(req.body, req.user!.id);
    return ApiResponse.ok(res, result, 'Stock adjusted');
  }),
};
