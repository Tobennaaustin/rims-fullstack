import { FilterQuery } from 'mongoose';
import { Customer, ICustomer } from '@/models';

export interface CustomerListFilter {
  search?: string;
  isActive?: boolean;
}

export const customerRepository = {
  create(data: Partial<ICustomer>) {
    return Customer.create(data);
  },

  findById(id: string) {
    return Customer.findById(id);
  },

  async paginate(filter: CustomerListFilter, skip: number, limit: number) {
    const query: FilterQuery<ICustomer> = {};
    if (typeof filter.isActive === 'boolean') query.isActive = filter.isActive;
    if (filter.search) {
      const rx = new RegExp(filter.search, 'i');
      query.$or = [{ fullName: rx }, { phone: rx }, { email: rx }];
    }
    const [items, total] = await Promise.all([
      Customer.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Customer.countDocuments(query),
    ]);
    return { items, total };
  },

  updateById(id: string, update: Partial<ICustomer>) {
    return Customer.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  },

  count(filter: FilterQuery<ICustomer> = {}) {
    return Customer.countDocuments(filter);
  },
};
