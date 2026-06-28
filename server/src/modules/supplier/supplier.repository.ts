import { FilterQuery } from 'mongoose';
import { Supplier, ISupplier } from '@/models';

export interface SupplierListFilter {
  search?: string;
  isActive?: boolean;
}

export const supplierRepository = {
  create(data: Partial<ISupplier>) {
    return Supplier.create(data);
  },

  findById(id: string) {
    return Supplier.findById(id);
  },

  async paginate(filter: SupplierListFilter, skip: number, limit: number) {
    const query: FilterQuery<ISupplier> = {};
    if (typeof filter.isActive === 'boolean') query.isActive = filter.isActive;
    if (filter.search) {
      const rx = new RegExp(filter.search, 'i');
      query.$or = [{ companyName: rx }, { contactPerson: rx }, { phone: rx }, { email: rx }];
    }
    const [items, total] = await Promise.all([
      Supplier.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Supplier.countDocuments(query),
    ]);
    return { items, total };
  },

  updateById(id: string, update: Partial<ISupplier>) {
    return Supplier.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  },
};
