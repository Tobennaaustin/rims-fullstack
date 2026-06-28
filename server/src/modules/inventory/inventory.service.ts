import mongoose from 'mongoose';
import { inventoryRepository } from './inventory.repository';
import { productRepository } from '@/modules/product/product.repository';
import { NotFoundError, BadRequestError } from '@/shared/errors';
import { activityLogService } from '@/services/activityLog.service';
import { AuditAction, MovementType } from '@/constants';
import { getPagination, buildMeta } from '@/shared/utils/pagination';
import { StockInDto, AdjustStockDto } from './inventory.validation';

export const inventoryService = {
  async list(query: { page?: unknown; limit?: unknown; search?: string; lowStockOnly?: boolean }) {
    const { page, limit, skip } = getPagination(query);
    const { items, total } = await inventoryRepository.paginate(
      { search: query.search, lowStockOnly: query.lowStockOnly },
      skip,
      limit,
    );
    return { items, meta: buildMeta(page, limit, total) };
  },

  async getByProduct(productId: string) {
    const inventory = await inventoryRepository.findByProduct(productId);
    if (!inventory) throw new NotFoundError('Inventory record');
    const product = await productRepository.findById(productId);
    return { ...inventory.toJSON(), product: product?.toJSON() ?? null };
  },

  async lowStock() {
    return inventoryRepository.lowStock();
  },

  async movements(productId: string, query: { page?: unknown; limit?: unknown }) {
    const { page, limit, skip } = getPagination(query);
    const { items, total } = await inventoryRepository.movements(productId, skip, limit);
    return { items: items.map((m) => m.toJSON()), meta: buildMeta(page, limit, total) };
  },

  /** Receive stock (FR-INV-1). Atomic increment + STOCK_IN ledger entry. */
  async stockIn(dto: StockInDto, actorId: string) {
    const product = await productRepository.findById(dto.productId);
    if (!product) throw new NotFoundError('Product');

    const session = await mongoose.startSession();
    try {
      let balanceAfter = 0;
      await session.withTransaction(async () => {
        const updated = await inventoryRepository.applyDelta(dto.productId, dto.quantity, session);
        if (!updated) throw new NotFoundError('Inventory record');
        balanceAfter = updated.quantityInStock;

        await inventoryRepository.recordMovement(
          {
            product: dto.productId,
            type: MovementType.STOCK_IN,
            quantity: dto.quantity,
            balanceAfter,
            reason: dto.reason ?? 'Stock received',
            reference: dto.reference,
            performedBy: actorId,
          },
          session,
        );

        await activityLogService.record({
          userId: actorId,
          action: AuditAction.INVENTORY_UPDATED,
          description: `Stock-in ${dto.quantity} of ${product.name} (balance ${balanceAfter})`,
          entityType: 'Inventory',
          entityId: product._id,
          session,
        });
      });
      return { product: product.toJSON(), quantityInStock: balanceAfter };
    } finally {
      await session.endSession();
    }
  },

  /** Adjust stock (FR-INV-3). Set an absolute value or apply a signed delta. */
  async adjust(dto: AdjustStockDto, actorId: string) {
    const product = await productRepository.findById(dto.productId);
    if (!product) throw new NotFoundError('Product');

    const current = await inventoryRepository.findByProduct(dto.productId);
    if (!current) throw new NotFoundError('Inventory record');

    const delta = dto.delta !== undefined ? dto.delta : dto.newQuantity! - current.quantityInStock;
    if (delta === 0) throw new BadRequestError('Adjustment results in no change');
    if (current.quantityInStock + delta < 0) {
      throw new BadRequestError('Adjustment would make stock negative');
    }

    const session = await mongoose.startSession();
    try {
      let balanceAfter = 0;
      await session.withTransaction(async () => {
        const updated = await inventoryRepository.applyDelta(dto.productId, delta, session);
        if (!updated) throw new BadRequestError('Adjustment would make stock negative');
        balanceAfter = updated.quantityInStock;

        await inventoryRepository.recordMovement(
          {
            product: dto.productId,
            type: MovementType.ADJUSTMENT,
            quantity: delta,
            balanceAfter,
            reason: dto.reason,
            performedBy: actorId,
          },
          session,
        );

        await activityLogService.record({
          userId: actorId,
          action: AuditAction.INVENTORY_UPDATED,
          description: `Adjusted ${product.name} by ${delta > 0 ? '+' : ''}${delta} (balance ${balanceAfter}) — ${dto.reason}`,
          entityType: 'Inventory',
          entityId: product._id,
          session,
        });
      });
      return { product: product.toJSON(), quantityInStock: balanceAfter };
    } finally {
      await session.endSession();
    }
  },
};
