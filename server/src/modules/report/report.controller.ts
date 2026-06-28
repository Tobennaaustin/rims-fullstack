import { Request, Response } from 'express';
import { reportService } from './report.service';
import { reportToPdf, reportToExcel, ReportMeta } from './report.export';
import { ApiResponse } from '@/shared/http/ApiResponse';
import { asyncHandler } from '@/shared/utils/asyncHandler';
import { ReportFormat } from './report.validation';

function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Return the report as JSON (default), or stream it as a PDF / Excel file. */
async function deliver(res: Response, meta: ReportMeta, format: ReportFormat = 'json') {
  const base = slug(meta.title);
  if (format === 'pdf') {
    const pdf = await reportToPdf(meta);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${base}.pdf"`);
    return res.send(pdf);
  }
  if (format === 'excel') {
    const xlsx = await reportToExcel(meta);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${base}.xlsx"`);
    return res.send(xlsx);
  }
  return ApiResponse.ok(res, meta, 'Report generated');
}

export const reportController = {
  sales: asyncHandler(async (req: Request, res: Response) => {
    const q = req.query as Record<string, string>;
    const meta = await reportService.salesReport({
      from: q.from,
      to: q.to,
      granularity: q.granularity as 'day' | 'week' | 'month' | undefined,
    });
    return deliver(res, meta, q.format as ReportFormat);
  }),

  topProducts: asyncHandler(async (req: Request, res: Response) => {
    const q = req.query as Record<string, string>;
    const meta = await reportService.topProductsReport({
      from: q.from,
      to: q.to,
      limit: q.limit ? Number(q.limit) : undefined,
    });
    return deliver(res, meta, q.format as ReportFormat);
  }),

  inventory: asyncHandler(async (req: Request, res: Response) => {
    const meta = await reportService.inventoryReport();
    return deliver(res, meta, (req.query.format as ReportFormat) ?? 'json');
  }),

  lowStock: asyncHandler(async (req: Request, res: Response) => {
    const meta = await reportService.lowStockReport();
    return deliver(res, meta, (req.query.format as ReportFormat) ?? 'json');
  }),

  suppliers: asyncHandler(async (req: Request, res: Response) => {
    const meta = await reportService.supplierReport();
    return deliver(res, meta, (req.query.format as ReportFormat) ?? 'json');
  }),

  customers: asyncHandler(async (req: Request, res: Response) => {
    const q = req.query as Record<string, string>;
    const meta = await reportService.customerReport({ from: q.from, to: q.to });
    return deliver(res, meta, q.format as ReportFormat);
  }),
};
