import mongoose from 'mongoose';
import { productRepository, ProductListFilter } from './product.repository';
import { inventoryRepository } from '@/modules/inventory/inventory.repository';
import { ConflictError, NotFoundError } from '@/shared/errors';
import { activityLogService } from '@/services/activityLog.service';
import { AuditAction, MovementType } from '@/constants';
import { IProduct } from '@/models';
import { CreateProductDto, UpdateProductDto } from './product.validation';
import { getPagination, buildMeta } from '@/shared/utils/pagination';

function cleanImage<T extends { imageUrl?: string }>(dto: T): T {
  if (dto.imageUrl === '') delete dto.imageUrl;
  return dto;
}

export const productService = {
  /**
   * Create a product and its companion inventory row atomically. If an opening
   * stock is supplied, an initial STOCK_IN movement is also recorded so the
   * ledger balance always matches the inventory quantity.
   */
  async create(dto: CreateProductDto, actorId: string) {
    const existing = await productRepository.findByNameAndCategory(dto.name, dto.category);
    if (existing) throw new ConflictError('A product with this name already exists in that category');

    const { openingStock = 0, ...productData } = cleanImage(dto);

    const session = await mongoose.startSession();
    try {
      let createdId = '';
      await session.withTransaction(async () => {
        const product = await productRepository.create(productData, session);
        createdId = product._id.toString();

        await inventoryRepository.createForProduct(createdId, openingStock, session);

        if (openingStock > 0) {
          await inventoryRepository.recordMovement(
            {
              product: createdId,
              type: MovementType.STOCK_IN,
              quantity: openingStock,
              balanceAfter: openingStock,
              reason: 'Opening stock',
              performedBy: actorId,
            },
            session,
          );
        }

        await activityLogService.record({
          userId: actorId,
          action: AuditAction.PRODUCT_CREATED,
          description: `Created product ${product.name} (${product.category})`,
          entityType: 'Product',
          entityId: product._id,
          session,
        });
      });

      return this.getById(createdId);
    } finally {
      await session.endSession();
    }
  },

  async list(query: { page?: unknown; limit?: unknown } & ProductListFilter) {
    const { page, limit, skip } = getPagination(query);
    const { items, total } = await productRepository.paginate(
      { search: query.search, category: query.category, isActive: query.isActive },
      skip,
      limit,
    );
    return { items, meta: buildMeta(page, limit, total) };
  },

  async categories() {
    return productRepository.listCategories();
  },

  /** Product with its current stock level merged in for convenience. */
  async getById(id: string) {
    const product = await productRepository.findById(id);
    if (!product) throw new NotFoundError('Product');
    const inventory = await inventoryRepository.findByProduct(id);
    return { ...product.toJSON(), quantityInStock: inventory?.quantityInStock ?? 0 };
  },

  async update(id: string, dto: UpdateProductDto, actorId: string) {
    const product = await productRepository.updateById(id, cleanImage(dto) as Partial<IProduct>);
    if (!product) throw new NotFoundError('Product');
    await activityLogService.record({
      userId: actorId,
      action: AuditAction.PRODUCT_UPDATED,
      description: `Updated product ${product.name}`,
      entityType: 'Product',
      entityId: product._id,
    });
    return this.getById(id);
  },

  /** Soft delete (BR-9): deactivate to keep historical sale references intact. */
  async remove(id: string, actorId: string) {
    const product = await productRepository.updateById(id, { isActive: false });
    if (!product) throw new NotFoundError('Product');
    await activityLogService.record({
      userId: actorId,
      action: AuditAction.PRODUCT_DELETED,
      description: `Deactivated product ${product.name}`,
      entityType: 'Product',
      entityId: product._id,
    });
    return this.getById(id);
  },
};
