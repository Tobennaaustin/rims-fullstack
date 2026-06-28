import { Request, Response } from 'express';
import { saleService } from './sale.service';
import { generateReceiptPdf } from './sale.receipt';
import { ApiResponse } from '@/shared/http/ApiResponse';
import { asyncHandler } from '@/shared/utils/asyncHandler';

interface PopulatedRef {
  fullName?: string;
  username?: string;
}

export const saleController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const sale = await saleService.create(req.body, req.user!.id);
    return ApiResponse.created(res, sale, 'Sale completed');
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const { items, meta } = await saleService.list(req.query as Record<string, unknown>);
    return ApiResponse.ok(res, items, 'Sales retrieved', meta);
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const sale = await saleService.getById(req.params.id);
    return ApiResponse.ok(res, sale, 'Sale retrieved');
  }),

  receipt: asyncHandler(async (req: Request, res: Response) => {
    const sale = await saleService.getById(req.params.id);
    const soldBy = sale.soldBy as PopulatedRef | undefined;
    const customer = sale.customer as PopulatedRef | null | undefined;

    const pdf = await generateReceiptPdf({
      receiptNo: sale.receiptNo,
      saleDate: sale.saleDate,
      cashier: soldBy?.fullName ?? soldBy?.username ?? 'N/A',
      customer: customer?.fullName ?? null,
      items: sale.items.map((i: { productName: string; quantity: number; unitPrice: number; subtotal: number }) => ({
        productName: i.productName,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        subtotal: i.subtotal,
      })),
      subTotal: sale.subTotal,
      vatRate: sale.vatRate,
      vatAmount: sale.vatAmount,
      totalAmount: sale.totalAmount,
      amountPaid: sale.amountPaid,
      changeGiven: sale.changeGiven,
      paymentMethod: sale.paymentMethod,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="receipt-${sale.receiptNo}.pdf"`);
    res.send(pdf);
  }),
};
