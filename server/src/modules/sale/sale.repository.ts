import { ClientSession, FilterQuery, Types } from 'mongoose';
import { Sale, ISale, SaleItem, ISaleItem } from '@/models';

export interface SaleListFilter {
  search?: string;
  customerId?: string;
  from?: Date;
  to?: Date;
}

export const saleRepository = {
  createSale(data: Partial<ISale>, session: ClientSession) {
    return Sale.create([data], { session }).then((docs) => docs[0]);
  },

  createItems(items: Partial<ISaleItem>[], session: ClientSession) {
    return SaleItem.insertMany(items, { session });
  },

  existsReceiptNo(receiptNo: string) {
    return Sale.exists({ receiptNo });
  },

  async findByIdWithItems(id: string) {
    const sale = await Sale.findById(id)
      .populate('customer', 'fullName phone email')
      .populate('soldBy', 'username fullName');
    if (!sale) return null;
    const items = await SaleItem.find({ sale: id });
    return { sale, items };
  },

  async paginate(filter: SaleListFilter, skip: number, limit: number) {
    const query: FilterQuery<ISale> = {};
    if (filter.customerId) query.customer = new Types.ObjectId(filter.customerId);
    if (filter.from || filter.to) {
      query.saleDate = {};
      if (filter.from) query.saleDate.$gte = filter.from;
      if (filter.to) query.saleDate.$lte = filter.to;
    }
    if (filter.search) query.receiptNo = new RegExp(filter.search, 'i');

    const [items, total] = await Promise.all([
      Sale.find(query)
        .populate('customer', 'fullName phone')
        .populate('soldBy', 'username fullName')
        .sort({ saleDate: -1 })
        .skip(skip)
        .limit(limit),
      Sale.countDocuments(query),
    ]);
    return { items, total };
  },

  async listByCustomer(customerId: string, skip: number, limit: number) {
    const query: FilterQuery<ISale> = { customer: new Types.ObjectId(customerId) };
    const [items, total] = await Promise.all([
      Sale.find(query).sort({ saleDate: -1 }).skip(skip).limit(limit),
      Sale.countDocuments(query),
    ]);
    return { items, total };
  },
};
