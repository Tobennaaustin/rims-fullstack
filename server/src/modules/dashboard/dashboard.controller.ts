import { Request, Response } from 'express';
import { dashboardService } from './dashboard.service';
import { ApiResponse } from '@/shared/http/ApiResponse';
import { asyncHandler } from '@/shared/utils/asyncHandler';

export const dashboardController = {
  summary: asyncHandler(async (_req: Request, res: Response) => {
    const data = await dashboardService.summary();
    return ApiResponse.ok(res, data, 'Dashboard summary retrieved');
  }),

  salesTrend: asyncHandler(async (req: Request, res: Response) => {
    const days = req.query.days ? Number(req.query.days) : 14;
    const data = await dashboardService.salesTrend(days);
    return ApiResponse.ok(res, data, 'Sales trend retrieved');
  }),
};
