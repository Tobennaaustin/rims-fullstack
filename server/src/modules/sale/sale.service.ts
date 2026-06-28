import mongoose, { Types } from 'mongoose';
import { saleRepository, SaleListFilter } from './sale.repository';
import { productRepository } from '@/modules/product/product.repository';
import { inventoryRepository } from '@/modules/inventory/inventory.repository';
import { customerRepository } from '@/modules/customer/customer.repository';
import { activityLogService } from '@/services/activityLog.service';
import { AuditAction, MovementType, PaymentMethod } from '@/constants';
import { BadRequestError, NotFoundError } from '@/shared/errors';
import { env } from '@/config/env';
import { money, applyVat } from '@/shared/utils/money';
import { getPagination, buildMeta } from '@/shared/utils/pagination';
import { CreateSaleDto } from './sale.validation';

/** Generate a unique receipt number, retrying on the rare collision. */
async function generateReceiptNo(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const stamp = new Date();
    const datePart = `${stamp.getFullYear()}${String(stamp.getMonth() + 1).padStart(2, '0')}${String(
      stamp.getDate(),
    ).padStart(2, '0')}`;
    const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
    const receiptNo = `RCP-${datePart}-${rand}`;
    const exists = await saleRepository.existsReceiptNo(receiptNo);
    if (!exists) return receiptNo;
  }
  throw new BadRequestError('Could not generate a unique receipt number, please retry');
}

interface PreparedItem {
  product: Types.ObjectId;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export const saleService = {
  /**
   * Process a point-of-sale transaction (FR-POS). The entire operation runs
   * inside a MongoDB transaction so that stock deduction, ledger movements,
   * the sale record and its line items either all commit or all roll back.
   * Stock is deducted atomically and rejected when insufficient (BR-3).
   */
  async create(dto: CreateSaleDto, actorId: string) {
    // 1. Resolve and validate products (single round-trip).
    const productIds = dto.items.map((i) => i.productId);
    const uniqueIds = [...new Set(productIds)];
    if (uniqueIds.length !== productIds.length) {
      throw new BadRequestError('Duplicate products in cart — combine quantities instead');
    }

    const prepared: PreparedItem[] = [];
    let subTotal = 0;
    for (const line of dto.items) {
      const product = await productRepository.findById(line.productId);
      if (!product || !product.isActive) {
        throw new BadRequestError(`Product ${line.productId} is unavailable`);
      }
      const lineSubtotal = money(product.sellingPrice * line.quantity);
      subTotal = money(subTotal + lineSubtotal);
      prepared.push({
        product: product._id,
        productName: product.name,
        quantity: line.quantity,
        unitPrice: product.sellingPrice,
        subtotal: lineSubtotal,
      });
    }

    // 2. Validate optional customer.
    if (dto.customerId) {
      const customer = await customerRepository.findById(dto.customerId);
      if (!customer) throw new NotFoundError('Customer');
    }

    // 3. Compute totals.
    const vatRate = env.vatRate;
    const { vatAmount, totalAmount } = applyVat(subTotal, vatRate);

    if (dto.amountPaid < totalAmount) {
      throw new BadRequestError(
        `Amount paid (${dto.amountPaid}) is less than the total due (${totalAmount})`,
      );
    }
    const changeGiven = money(dto.amountPaid - totalAmount);
    const receiptNo = await generateReceiptNo();

    // 4. Commit atomically.
    const session = await mongoose.startSession();
    try {
      let saleId = '';
      await session.withTransaction(async () => {
        // Deduct stock for each line, guarding against negative balances.
        for (const item of prepared) {
          const updated = await inventoryRepository.applyDelta(
            item.product.toString(),
            -item.quantity,
            session,
          );
          if (!updated) {
            throw new BadRequestError(`Insufficient stock for ${item.productName}`);
          }
          await inventoryRepository.recordMovement(
            {
              product: item.product.toString(),
              type: MovementType.SALE,
              quantity: -item.quantity,
              balanceAfter: updated.quantityInStock,
              reason: 'Sale',
              reference: receiptNo,
              performedBy: actorId,
            },
            session,
          );
        }

        const sale = await saleRepository.createSale(
          {
            receiptNo,
            customer: dto.customerId ? new Types.ObjectId(dto.customerId) : null,
            soldBy: new Types.ObjectId(actorId),
            subTotal,
            vatRate,
            vatAmount,
            totalAmount,
            amountPaid: dto.amountPaid,
            changeGiven,
            paymentMethod: dto.paymentMethod as PaymentMethod,
            saleDate: new Date(),
          },
          session,
        );
        saleId = sale._id.toString();

        await saleRepository.createItems(
          prepared.map((p) => ({ ...p, sale: sale._id })),
          session,
        );

        await activityLogService.record({
          userId: actorId,
          action: AuditAction.SALE_CREATED,
          description: `Sale ${receiptNo} — ${prepared.length} item(s), total ${totalAmount}`,
          entityType: 'Sale',
          entityId: sale._id,
          session,
        });
      });

      return this.getById(saleId);
    } finally {
      await session.endSession();
    }
  },

  async list(query: { page?: unknown; limit?: unknown } & Omit<SaleListFilter, 'from' | 'to'> & { from?: string; to?: string }) {
    const { page, limit, skip } = getPagination(query);
    const { items, total } = await saleRepository.paginate(
      {
        search: query.search,
        customerId: query.customerId,
        from: query.from ? new Date(query.from) : undefined,
        to: query.to ? new Date(query.to) : undefined,
      },
      skip,
      limit,
    );
    return { items: items.map((s) => s.toJSON()), meta: buildMeta(page, limit, total) };
  },

  async getById(id: string) {
    const result = await saleRepository.findByIdWithItems(id);
    if (!result) throw new NotFoundError('Sale');
    return { ...result.sale.toJSON(), items: result.items.map((i) => i.toJSON()) };
  },
};
