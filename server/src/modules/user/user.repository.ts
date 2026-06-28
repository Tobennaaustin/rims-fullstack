import { FilterQuery } from 'mongoose';
import { User, IUser } from '@/models';

export interface UserListFilter {
  search?: string;
  role?: string;
  isActive?: boolean;
}

export const userRepository = {
  create(data: Partial<IUser>) {
    return User.create(data);
  },

  findById(id: string) {
    return User.findById(id);
  },

  findByUsername(username: string) {
    return User.findOne({ username });
  },

  async paginate(filter: UserListFilter, skip: number, limit: number) {
    const query: FilterQuery<IUser> = {};
    if (filter.role) query.role = filter.role;
    if (typeof filter.isActive === 'boolean') query.isActive = filter.isActive;
    if (filter.search) {
      const rx = new RegExp(filter.search, 'i');
      query.$or = [{ username: rx }, { fullName: rx }, { email: rx }];
    }
    const [items, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(query),
    ]);
    return { items, total };
  },

  updateById(id: string, update: Partial<IUser>) {
    return User.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  },
};
