import { ClientSession, FilterQuery, PipelineStage } from 'mongoose';
import { Inventory, IInventory, InventoryMovement, IInventoryMovement } from '@/models';
import { MovementType } from '@/constants';

export interface InventoryListFilter {
  search?: string;
  lowStockOnly?: boolean;
}

export interface MovementInput {
  product: string;
  type: MovementType;
  quantity: number; // signed
  balanceAfter: number;
  reason?: string;
  reference?: string;
  performedBy: string;
}

export const inventoryRepository = {
  /** Create the 1:1 inventory row for a product (used at product creation). */
  createForProduct(productId: string, openingStock: number, session?: ClientSession) {
    return Inventory.create(
      [{ product: productId, quantityInStock: openingStock, lastUpdated: new Date() }],
      session ? { session } : {},
    ).then((docs) => docs[0]);
  },

  findByProduct(productId: string, session?: ClientSession) {
    const q = Inventory.findOne({ product: productId });
    if (session) q.session(session);
    return q;
  },

  /**
   * Atomically apply a signed stock delta. For decrements, the conditional
   * filter `quantityInStock >= -delta` guarantees stock never goes negative
   * (BR-2) even under concurrent writes. Returns null when the guard fails.
   */
  applyDelta(productId: string, delta: number, session?: ClientSession) {
    const filter: FilterQuery<IInventory> = { product: productId };
    if (delta < 0) filter.quantityInStock = { $gte: -delta };
    return Inventory.findOneAndUpdate(
      filter,
      { $inc: { quantityInStock: delta }, $set: { lastUpdated: new Date() } },
      { new: true, ...(session ? { session } : {}) },
    );
  },

  /** Overwrite stock to an absolute value (used by hard "set" adjustments). */
  setQuantity(productId: string, quantity: number, session?: ClientSession) {
    return Inventory.findOneAndUpdate(
      { product: productId },
      { $set: { quantityInStock: quantity, lastUpdated: new Date() } },
      { new: true, ...(session ? { session } : {}) },
    );
  },

  recordMovement(input: MovementInput, session?: ClientSession) {
    return InventoryMovement.create(
      [
        {
          product: input.product,
          type: input.type,
          quantity: input.quantity,
          balanceAfter: input.balanceAfter,
          reason: input.reason,
          reference: input.reference,
          performedBy: input.performedBy,
        },
      ],
      session ? { session } : {},
    ).then((docs) => docs[0]);
  },

  async paginate(filter: InventoryListFilter, skip: number, limit: number) {
    // Join products so we can search by product name/category and compare
    // against each product's own reorder level for the low-stock view.
    const match: Record<string, unknown> = {};
    const pipeline: PipelineStage[] = [
      { $lookup: { from: 'products', localField: 'product', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' },
    ];

    if (filter.search) {
      const rx = new RegExp(filter.search, 'i');
      match.$or = [{ 'product.name': rx }, { 'product.category': rx }];
    }
    if (filter.lowStockOnly) {
      pipeline.push({ $match: { $expr: { $lte: ['$quantityInStock', '$product.reorderLevel'] } } });
    }
    if (Object.keys(match).length > 0) pipeline.push({ $match: match });

    const dataPipeline: PipelineStage[] = [
      ...pipeline,
      { $sort: { quantityInStock: 1 } },
      { $skip: skip },
      { $limit: limit },
    ];
    const countPipeline: PipelineStage[] = [...pipeline, { $count: 'total' }];

    const [items, countResult] = await Promise.all([
      Inventory.aggregate(dataPipeline),
      Inventory.aggregate(countPipeline),
    ]);
    const total = countResult[0]?.total ?? 0;
    return { items, total };
  },

  async lowStock(): Promise<Array<Record<string, unknown>>> {
    return Inventory.aggregate([
      { $lookup: { from: 'products', localField: 'product', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' },
      { $match: { 'product.isActive': true, $expr: { $lte: ['$quantityInStock', '$product.reorderLevel'] } } },
      { $sort: { quantityInStock: 1 } },
    ]);
  },

  async movements(productId: string, skip: number, limit: number) {
    const query: FilterQuery<IInventoryMovement> = { product: productId };
    const [items, total] = await Promise.all([
      InventoryMovement.find(query)
        .populate('performedBy', 'username fullName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      InventoryMovement.countDocuments(query),
    ]);
    return { items, total };
  },
};
