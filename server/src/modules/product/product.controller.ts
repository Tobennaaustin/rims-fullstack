import { Request, Response } from 'express';
import { productService } from './product.service';
import { ApiResponse } from '@/shared/http/ApiResponse';
import { asyncHandler } from '@/shared/utils/asyncHandler';

export const productController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.create(req.body, req.user!.id);
    return ApiResponse.created(res, product, 'Product created');
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const { items, meta } = await productService.list(req.query as Record<string, unknown>);
    return ApiResponse.ok(res, items, 'Products retrieved', meta);
  }),

  categories: asyncHandler(async (_req: Request, res: Response) => {
    const categories = await productService.categories();
    return ApiResponse.ok(res, categories, 'Categories retrieved');
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.getById(req.params.id);
    return ApiResponse.ok(res, product, 'Product retrieved');
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.update(req.params.id, req.body, req.user!.id);
    return ApiResponse.ok(res, product, 'Product updated');
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.remove(req.params.id, req.user!.id);
    return ApiResponse.ok(res, product, 'Product deactivated');
  }),
};
